import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import {
  encodingFor,
  INITIAL_TIER,
  nextTier,
  STATS_INTERVAL_MS,
  statsToSample,
  UPGRADE_SAMPLES,
  VIDEO_CONSTRAINTS,
} from "./quality.js";

const CAMERA_ERRORS = new Set(["NotFoundError", "NotAllowedError", "OverconstrainedError"]);
const END_EVENTS = ["call:ended", "call:rejected", "call:expired", "call:cancelled"];

function emitWithAck(socket, event, payload) {
  return new Promise((resolve) => socket.emit(event, payload, resolve));
}

// Pide cámara y micrófono; si falla la cámara sigue sólo con audio. null = sin micrófono.
async function getMedia() {
  try {
    return { stream: await navigator.mediaDevices.getUserMedia(VIDEO_CONSTRAINTS), camera: true };
  } catch (error) {
    if (!CAMERA_ERRORS.has(error?.name)) {
      return null;
    }
  }
  try {
    return { stream: await navigator.mediaDevices.getUserMedia({ audio: true }), camera: false };
  } catch {
    return null;
  }
}

// Videollamada 1:1 de una sesión con RTCPeerConnection nativo. Handshake determinístico: tras
// call:accepted cada lado se prepara (medios → servidores ICE → RTCPeerConnection), el invitado
// emite call:ready y recién ahí quien propuso ofrece. El servidor sólo reenvía señalización.
export function useVideoCall({ sessionId, socket }) {
  const [status, setStatus] = useState("idle"); // idle | outgoing | incoming | connecting | active
  const [incoming, setIncoming] = useState(null); // { callId, from, expiresAt }
  const [outgoing, setOutgoing] = useState(null); // { callId, expiresAt }
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [tierId, setTierId] = useState(INITIAL_TIER);
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  // Cámara del compañero según su último aviso por el canal de datos (null = todavía no avisó).
  const [remoteCamera, setRemoteCamera] = useState(null);
  const [error, setError] = useState(null);
  const [endedReason, setEndedReason] = useState(null);

  // Estado mutable de la llamada en curso: los handlers de socket lo leen sin re-registrarse.
  const call = useRef(null);

  const cleanup = useCallback(() => {
    const current = call.current;
    call.current = null;
    if (current) {
      clearInterval(current.statsTimer);
      current.pc?.close();
      for (const track of current.stream?.getTracks() ?? []) {
        track.stop();
      }
    }
    setStatus("idle");
    setIncoming(null);
    setOutgoing(null);
    setLocalStream(null);
    setRemoteStream(null);
    setTierId(INITIAL_TIER);
    setCameraOn(true);
    setMicOn(true);
    setRemoteCamera(null);
  }, []);

  // setParameters sólo cuando setLocalDescription ya resolvió: antes no hay encodings.
  const applyTier = useCallback((current, tier) => {
    if (!current.localDescriptionSet) {
      return;
    }
    for (const sender of current.pc.getSenders()) {
      if (sender.track?.kind !== "video") {
        continue;
      }
      const params = sender.getParameters();
      sender
        .setParameters({
          ...params,
          encodings: [{ ...(params.encodings?.[0] ?? {}), ...encodingFor(tier) }],
        })
        .catch(() => {});
    }
  }, []);

  const startStats = useCallback(
    (current) => {
      if (current.statsTimer) {
        return;
      }
      current.statsTimer = setInterval(async () => {
        if (call.current !== current) {
          return;
        }
        const report = await current.pc.getStats();
        current.samples = [...current.samples, statsToSample([...report.values()])].slice(
          -UPGRADE_SAMPLES,
        );
        const next = nextTier(current.tier, current.samples);
        if (next !== current.tier) {
          // Las muestras viejas describen otro tier.
          current.samples = [];
          current.tier = next;
          setTierId(next);
          applyTier(current, next);
        }
      }, STATS_INTERVAL_MS);
    },
    [applyTier],
  );

  const flushCandidates = useCallback(async (current) => {
    current.remoteDescriptionSet = true;
    for (const candidate of current.pendingCandidates.splice(0)) {
      await current.pc.addIceCandidate(candidate).catch(() => {});
    }
  }, []);

  const makeOffer = useCallback(
    async (current) => {
      const offer = await current.pc.createOffer();
      await current.pc.setLocalDescription(offer);
      current.localDescriptionSet = true;
      applyTier(current, current.tier);
      socket.emit("call:offer", { callId: current.callId, sdp: offer.sdp });
    },
    [socket, applyTier],
  );

  const prepare = useCallback(
    async (current) => {
      const media = await getMedia();
      if (call.current !== current) {
        for (const track of media?.stream.getTracks() ?? []) {
          track.stop();
        }
        return;
      }
      if (!media) {
        setError("mic_unavailable");
        socket.emit("call:hangup", { callId: current.callId, reason: "failed" });
        cleanup();
        return;
      }
      current.stream = media.stream;
      current.cameraOn = media.camera;
      setLocalStream(media.stream);
      setCameraOn(media.camera);
      if (!media.camera) {
        setError("camera_unavailable");
      }
      const { iceServers } = await api.get("/api/calls/ice-servers");
      const pc = new RTCPeerConnection({ iceServers });
      current.pc = pc;
      for (const track of media.stream.getTracks()) {
        pc.addTrack(track, media.stream);
      }
      // Canal de datos entre los dos navegadores (sin pasar por el servidor) para avisar si la cámara
      // está prendida: así el otro muestra el personaje en vez de un video negro. Lo abre quien
      // propone, antes de ofrecer, para que entre en la primera negociación.
      const watchChannel = (channel) => {
        current.channel = channel;
        channel.onopen = () => sendCameraState(current);
        channel.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            if (typeof message.camera === "boolean" && call.current === current) {
              setRemoteCamera(message.camera);
            }
          } catch {
            // Mensaje roto: se ignora.
          }
        };
      };
      if (current.role === "proposer") {
        watchChannel(pc.createDataChannel("state"));
      } else {
        pc.ondatachannel = (event) => watchChannel(event.channel);
      }
      pc.ontrack = (event) => setRemoteStream(event.streams[0] ?? new MediaStream([event.track]));
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("call:ice", { callId: current.callId, candidate: event.candidate.toJSON() });
        }
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setStatus("active");
          startStats(current);
        } else if (pc.connectionState === "failed") {
          socket.emit("call:hangup", { callId: current.callId, reason: "failed" });
        }
      };
      current.prepared = true;
      if (current.role === "invitee") {
        socket.emit("call:ready", { callId: current.callId });
      } else if (current.readyReceived) {
        await makeOffer(current);
      }
    },
    [socket, cleanup, startStats, makeOffer],
  );

  // Handlers registrados una vez por socket; filtran por la llamada en curso.
  useEffect(() => {
    const isCurrent = (callId) => call.current?.callId === callId;
    const handlers = {
      "call:proposed": (payload) => {
        if (payload.sessionId !== sessionId || call.current) {
          return;
        }
        call.current = newCall(payload.callId, "invitee");
        setEndedReason(null);
        setIncoming(payload);
        setStatus("incoming");
      },
      "call:accepted": ({ callId }) => {
        if (!isCurrent(callId)) {
          return;
        }
        setIncoming(null);
        setOutgoing(null);
        setStatus("connecting");
        prepare(call.current).catch(() => {
          socket.emit("call:hangup", { callId, reason: "failed" });
        });
      },
      // En quien propuso: el invitado ya está listo. Si todavía se está preparando, ofrece al terminar.
      "call:ready": ({ callId }) => {
        const current = call.current;
        if (!isCurrent(callId) || current.role !== "proposer") {
          return;
        }
        if (current.prepared) {
          makeOffer(current);
        } else {
          current.readyReceived = true;
        }
      },
      "call:offer": async ({ callId, sdp }) => {
        const current = call.current;
        if (!isCurrent(callId) || !current.pc) {
          return;
        }
        await current.pc.setRemoteDescription({ type: "offer", sdp });
        await flushCandidates(current);
        const answer = await current.pc.createAnswer();
        await current.pc.setLocalDescription(answer);
        current.localDescriptionSet = true;
        applyTier(current, current.tier);
        socket.emit("call:answer", { callId, sdp: answer.sdp });
      },
      "call:answer": async ({ callId, sdp }) => {
        const current = call.current;
        if (!isCurrent(callId) || !current.pc) {
          return;
        }
        await current.pc.setRemoteDescription({ type: "answer", sdp });
        await flushCandidates(current);
      },
      // Candidatos que llegan antes de setRemoteDescription se encolan.
      "call:ice": ({ callId, candidate }) => {
        const current = call.current;
        if (!isCurrent(callId)) {
          return;
        }
        if (current.pc && current.remoteDescriptionSet) {
          current.pc.addIceCandidate(candidate).catch(() => {});
        } else {
          current.pendingCandidates.push(candidate);
        }
      },
    };
    for (const event of END_EVENTS) {
      handlers[event] = ({ callId, reason }) => {
        if (isCurrent(callId)) {
          setEndedReason(reason ?? event.replace("call:", ""));
          cleanup();
        }
      };
    }
    for (const [event, handler] of Object.entries(handlers)) {
      socket.on(event, handler);
    }
    return () => {
      for (const [event, handler] of Object.entries(handlers)) {
        socket.off(event, handler);
      }
    };
  }, [socket, sessionId, prepare, makeOffer, flushCandidates, applyTier, cleanup]);

  // Al salir de la pantalla con una llamada abierta, se corta.
  useEffect(
    () => () => {
      if (call.current) {
        socket.emit("call:hangup", { callId: call.current.callId });
        cleanup();
      }
    },
    [socket, cleanup],
  );

  async function propose() {
    setError(null);
    setEndedReason(null);
    const ack = await emitWithAck(socket, "call:propose", { sessionId });
    if (!ack?.ok) {
      setError(ack?.error?.code ?? "INTERNAL");
      return;
    }
    call.current = newCall(ack.callId, "proposer");
    setOutgoing({ callId: ack.callId, expiresAt: ack.expiresAt });
    setStatus("outgoing");
  }

  async function respond(accept) {
    const callId = call.current?.callId;
    if (!callId) {
      return;
    }
    const ack = await emitWithAck(socket, "call:respond", { callId, accept });
    if (!accept || !ack?.ok) {
      if (!ack?.ok) {
        setError(ack?.error?.code ?? "INTERNAL");
      }
      cleanup();
    }
  }

  function cancel() {
    if (call.current) {
      socket.emit("call:cancel", { callId: call.current.callId });
      cleanup();
    }
  }

  function hangup() {
    if (call.current) {
      socket.emit("call:hangup", { callId: call.current.callId });
      setEndedReason("hangup");
      cleanup();
    }
  }

  function toggleTracks(kind, enabled) {
    for (const track of call.current?.stream?.getTracks() ?? []) {
      if (track.kind === kind) {
        track.enabled = enabled;
      }
    }
  }

  function toggleCamera() {
    toggleTracks("video", !cameraOn);
    setCameraOn(!cameraOn);
    if (call.current) {
      call.current.cameraOn = !cameraOn;
      sendCameraState(call.current);
    }
  }

  function toggleMic() {
    toggleTracks("audio", !micOn);
    setMicOn(!micOn);
  }

  return {
    status,
    incoming,
    outgoing,
    localStream,
    remoteStream,
    tierId,
    cameraOn,
    micOn,
    remoteCamera,
    error,
    endedReason,
    propose,
    respond,
    cancel,
    hangup,
    toggleCamera,
    toggleMic,
  };
}

function newCall(callId, role) {
  return {
    callId,
    role,
    pc: null,
    stream: null,
    prepared: false,
    readyReceived: false,
    localDescriptionSet: false,
    remoteDescriptionSet: false,
    pendingCandidates: [],
    samples: [],
    tier: INITIAL_TIER,
    statsTimer: null,
    channel: null,
    cameraOn: true,
  };
}

// Le cuenta al otro navegador si la cámara está prendida (si el canal ya está abierto).
function sendCameraState(current) {
  const hasVideo = current.stream?.getVideoTracks().length > 0;
  if (current.channel?.readyState === "open") {
    current.channel.send(JSON.stringify({ camera: Boolean(current.cameraOn && hasVideo) }));
  }
}

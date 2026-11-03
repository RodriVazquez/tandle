import { characterImage } from "../../components/characters.js";

// Cara de alguien sin cámara: su foto en un círculo o su personaje.
export default function CallFace({ person, className }) {
  if (person?.hasPhoto && person.id) {
    return (
      <img
        src={`/api/users/${person.id}/avatar`}
        alt=""
        className={`aspect-square rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <img
      src={characterImage(person?.avatarPreset)}
      alt=""
      className={`object-contain ${className}`}
    />
  );
}

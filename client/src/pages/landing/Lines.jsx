import { Fragment } from "react";

// Los textos con saltos forzados ("Habla con\nquien lo\nhabla.") se cortan con <br>, como en el
// HTML original de la landing.
export default function Lines({ text }) {
  return text.split("\n").map((line, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: las líneas de un texto fijo no cambian de orden.
    <Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </Fragment>
  ));
}

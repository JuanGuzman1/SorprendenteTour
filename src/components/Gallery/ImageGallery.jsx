import React from "react";
import "./ImageGallery.scss";
export default function ImageGallery({
  data
}) {
  return <div className="image-gallery">{data.map((source, index) => /\.mp4(?:\?|$)/i.test(source) ? <video key={source} controls preload="none" aria-label={"Video del recorrido " + (index + 1)}><source src={source} type="video/mp4" /></video> : <img key={source} src={source} alt={"Fotografía del hospedaje o recorrido " + (index + 1)} width="480" height="360" loading="lazy" decoding="async" />)}</div>;
}

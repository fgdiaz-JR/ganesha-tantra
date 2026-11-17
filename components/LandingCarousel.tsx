"use client";

import { useState } from "react";

const slides = [
  ["01", "Conoce la comunidad", "Personas que comparten sus conocimientos y experiencias."],
  ["02", "Explora habilidades", "Encuentra talentos según tus intereses y tu ritmo."],
  ["03", "Crea tu perfil", "Presenta lo que sabes hacer de forma clara y humana."],
  ["04", "Propón un trueque", "Intercambia habilidades sin barreras económicas."],
  ["05", "Crece acompañado", "Construye colaboraciones seguras y significativas."],
];

export function LandingCarousel() {
  const [current, setCurrent] = useState(0);
  const slide = slides[current];

  return (
    <section className="space-y-5" aria-labelledby="how-it-works-title">
      <div>
        <p className="eyebrow">Así funciona</p>
        <h2 id="how-it-works-title" className="mt-2 text-3xl font-bold">Un recorrido sencillo, paso a paso.</h2>
      </div>
      <div className="surface carousel-card">
        <div className="carousel-placeholder" aria-label={`Espacio reservado para la foto ${slide[0]}`}>
          <span>Foto {slide[0]}</span>
          <small>Imagen de Ganesha Tantra próximamente</small>
        </div>
        <div className="space-y-3">
          <span className="chip chip-green">{slide[0]} / 05</span>
          <h3 className="text-2xl font-bold">{slide[1]}</h3>
          <p className="muted">{slide[2]}</p>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-2" aria-label="Seleccionar paso">
            {slides.map((item, index) => <button key={item[0]} type="button" className={`carousel-dot ${index === current ? "is-active" : ""}`} onClick={() => setCurrent(index)} aria-label={`Ver paso ${item[0]}`} aria-current={index === current ? "true" : undefined} />)}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setCurrent((current + slides.length - 1) % slides.length)} aria-label="Paso anterior">Anterior</button>
            <button type="button" className="btn btn-primary" onClick={() => setCurrent((current + 1) % slides.length)}>Siguiente</button>
          </div>
        </div>
      </div>
    </section>
  );
}

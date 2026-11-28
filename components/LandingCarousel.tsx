"use client";

import { useState } from "react";
import Image from "next/image";

const slides = [
  { number: "01", title: "Conoce la comunidad", description: "Personas que comparten sus conocimientos y experiencias.", image: "/carrusel/01-conoce-la-comunidad.jpg" },
  { number: "02", title: "Explora habilidades", description: "Encuentra talentos según tus intereses y tu ritmo.", image: "/carrusel/02-explora-habilidades.jpg" },
  { number: "03", title: "Crea tu perfil", description: "Presenta lo que sabes hacer de forma clara y humana.", image: "/carrusel/03-crea-tu-perfil.jpg" },
  { number: "04", title: "Propón un trueque", description: "Intercambia habilidades sin barreras económicas.", image: "/carrusel/04-propon-un-trueque.jpg" },
  { number: "05", title: "Crece acompañado", description: "Construye colaboraciones seguras y significativas.", image: "/carrusel/05-crece-acompanado.jpg" },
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
        <div className="carousel-image">
          <Image
            key={slide.image}
            src={slide.image}
            alt={slide.title}
            fill
            priority={current === 0}
            sizes="(max-width: 768px) 100vw, 55vw"
            className="object-cover"
          />
        </div>
        <div className="space-y-3">
          <span className="chip chip-green">{slide.number} / 05</span>
          <h3 className="text-2xl font-bold">{slide.title}</h3>
          <p className="muted">{slide.description}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2" aria-label="Seleccionar paso">
            {slides.map((item, index) => <button key={item.number} type="button" className={`carousel-dot ${index === current ? "is-active" : ""}`} onClick={() => setCurrent(index)} aria-label={`Ver paso ${item.number}`} aria-current={index === current ? "true" : undefined} />)}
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

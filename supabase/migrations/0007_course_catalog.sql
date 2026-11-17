alter table public.courses
add column category text;

update public.courses
set category = 'Oficios Prácticos'
where category is null;

alter table public.courses
alter column category set not null;

alter table public.courses
add constraint courses_category_check
check (category in ('Oficios Prácticos', 'Tecnología y Competencias Digitales', 'Emprendimiento y Finanzas'));

drop policy if exists "moderator courses insert" on public.courses;
drop policy if exists "moderator courses update" on public.courses;
drop policy if exists "moderator courses delete" on public.courses;
drop policy if exists "moderator lessons write" on public.course_lessons;

create policy "moderator courses insert"
on public.courses for insert to authenticated
with check (public.is_moderator() and creator_id = auth.uid());

create policy "moderator courses update"
on public.courses for update
using (public.is_moderator())
with check (public.is_moderator());

create policy "moderator courses delete"
on public.courses for delete
using (public.is_moderator());

create policy "moderator lessons write"
on public.course_lessons for all
using (public.is_moderator())
with check (public.is_moderator());

insert into public.courses (creator_id, category, title, description, status)
select p.id, catalog.category, catalog.title, catalog.description, 'borrador'
from public.profiles p
cross join (values
  ('Oficios Prácticos', 'Marroquinería básica', 'Elaboración artesanal de accesorios, corte, pegado y costura básica en cuero o materiales sintéticos.'),
  ('Oficios Prácticos', 'Diseño y arreglo de uñas', 'Manicura básica, cuidado, esmaltado y técnicas iniciales de decoración estética.'),
  ('Oficios Prácticos', 'Confección, diseño textil y patronaje', 'Técnicas de costura, reciclaje de prendas y diseño de moda sostenible.'),
  ('Oficios Prácticos', 'Cocina básica (sal)', 'Preparación de platos cotidianos equilibrados, técnicas base de cocción, higiene y manipulación segura de alimentos.'),
  ('Oficios Prácticos', 'Cocina básica (postres)', 'Repostería sencilla, manejo de masas básicas, postres fríos y horneados ideales para emprender desde casa.'),
  ('Tecnología y Competencias Digitales', 'Alfabetización digital avanzada', 'Manejo eficiente de hojas de cálculo, procesadores de texto y herramientas en la nube.'),
  ('Tecnología y Competencias Digitales', 'Introducción al desarrollo web y diseño de interfaces', 'Creación de páginas básicas y nociones de accesibilidad web.'),
  ('Tecnología y Competencias Digitales', 'Gestión de redes sociales para emprendimientos', 'Uso estratégico de Instagram, TikTok o Facebook para posicionar productos o servicios.'),
  ('Tecnología y Competencias Digitales', 'Seguridad informática básica', 'Buenas prácticas para proteger la privacidad y evitar estafas en internet.'),
  ('Tecnología y Competencias Digitales', 'Mantenimiento y reparación básica de equipos', 'Diagnóstico de fallas comunes en computadoras, dispositivos móviles o electrodomésticos.'),
  ('Tecnología y Competencias Digitales', 'Instalaciones residenciales básicas', 'Instalación de telecomunicaciones, redes domésticas seguras e IoT.'),
  ('Emprendimiento y Finanzas', 'Educación financiera para la vida diaria', 'Cómo presupuestar, ahorrar y manejar microcréditos o trueques de forma justa.'),
  ('Emprendimiento y Finanzas', 'Modelo de negocio básico (Canvas simplificado)', 'Cómo pasar de una habilidad empírica a un servicio estructurado y listo para ofrecerse en la plataforma.'),
  ('Emprendimiento y Finanzas', 'Atención al cliente y ventas efectivas', 'Técnicas de comunicación persuasiva y manejo de negociaciones en trueques.')
) as catalog(category, title, description) on true
where p.role = 'super'
  and not exists (
    select 1 from public.courses c
    where c.title = catalog.title
  );

# CHRONOS ÉON 01 · Director’s cut

Base verificable `5ee3b3c`. El reloj, la linealidad meridiana, la escala tipográfica editorial, el scrim del header y el diagrama C01 son parte de la continuidad.

## Diagnóstico inicial

El momento más fuerte de la base ocurre en el destello de la esfera, cerca de 1,1 s en desktop. El reloj domina el encuadre y la luz comunica su forma. El medio del barrido duplica partes del dial porque las dos exposiciones llevan cámaras distintas. El iris ya propone un viaje al calibre, pero su plano interior usa un macro estático que cambia de escala. Craft conserva composición editorial, con ritmo repetitivo entre láminas y un corte seco hacia Precision. El configurador funciona y muestra correctamente doce combinaciones. Su visualización está limitada a la fotografía de cuerpo entero. La escala y el grano del CGI siguen limitando los primeros planos extremos.

El iris original era la transición con mayor potencial narrativo. Las entradas de textos y láminas daban ritmo y cumplían una función ambiental. El configurador era el tramo más cercano a una plantilla de catálogo por su par repetido de imagen y controles. Los recursos originales y el renderizador permitían registrar exposiciones, mover una cámara común y fotografiar detalles por variante. Esas tres intervenciones acercan la experiencia a una campaña con continuidad entre planos. Craft sigue siendo una pausa de lectura entre pulsos de movimiento.

| Límite | Decisión |
|---|---|
| Fidelidad de los recursos | Exposiciones registradas cámara a cámara. Conservar las geometrías y añadir tomas propias. |
| Ritmo del hero | Texto legible temprano. La luz cruza la esfera como acción principal. |
| Continuidad | Dolly oblicuo y acercamiento real a través de una apertura óptica, con la escena estática como alternativa. |
| Interacción | Inspección de caja, acabado y unión de correa desde dos encuadres por vista. |
| Rendimiento y tolerancia a fallos | Cargar el tramo óptico tras intención de scroll y las imágenes de inspección bajo demanda. Mantener los estados base antes de las mejoras. |

## Tres momentos

1. **Ignition.** La escena abre con la silueta registrada sobre la misma cámara. En desktop, una franja revela índices, chaflán y ruedas. En móvil, el encuadre vertical deja entrar la corona y la película conserva el movimiento de cámara. La información de producto queda anclada a la izquierda o arriba.
2. **Through the sapphire.** El círculo nace en el cristal. Al ampliarse, la cámara se acerca al calibre y gira hacia el tren. La geometría entra en cuadro por la misma trayectoria del modelo. El iris estático mantiene un corte entendible cuando faltan frames.
3. **Atelier.** Cambiar caja, caucho o vista mantiene el reloj como referencia. La inspección acerca al material con su propia toma frontal o trasera. Se conserva el render anterior durante el cambio y se indica el estado de carga.

Paleta vigente de obsidiana, grafito, titanio, champagne, rubí y marfil. Instrument Serif lleva titulares e Inter lleva lectura funcional. La página conserva tres pausas visuales en materiales, diagrama y cierre. Los cambios de ritmo se apoyan en el recorte y la escala, con una edición estática equivalente.

## Tecnología

Pipeline A de Creative Showcase. GSAP y ScrollTrigger orquestan el recorrido existente. WebGL2 aporta la luz en la portada. Canvas 2D dibuja los frames de inspección cinematográfica exclusivamente cuando cambia su progreso. CSS gestiona composición y controles. Se reutilizan el estudio local y FFmpeg. La variedad de nuevos renders surge de la cámara y del material, con un solo modelo fuente. El visor 3D permanece sujeto a G-3D.

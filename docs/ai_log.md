# AI log (borrador: reescríbelo con tus palabras)

## Qué pedí y salió bien a la primera
- Generar datos inventados con errores a propósito y una lista exacta de los errores (la "verdad").
- Crear las tablas en Supabase y cargar los datos; comprobé que el número de filas coincidía con los archivos.

## Qué hizo mal con total seguridad y cómo lo pillé
- La primera regla de identidad fusionó a un padre y a su hijo que se llaman igual (Iker Santana) y comparten el email familiar. Lo vi al comparar el resultado con la lista de verdad. Arreglo: si coinciden email y nombre pero el móvil es distinto, no se fusiona y va a revisión.
- (Añade aquí lo que veas tú al probar la web.)

## Qué decidí / arreglé yo
- No guardar la discapacidad en el CRM (dato de salud).
- Que los menores sin autorización de sus padres no cuenten como "con consentimiento".
- (Añade tus decisiones.)

## Algo que ahora entiendo y antes no
- (Por ejemplo: por qué el email no puede ser el identificador.)

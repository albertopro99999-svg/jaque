# JAQUE Cloud — configuración

La integración está preparada para Supabase. Para activar cuentas, ranking global y solicitudes de amistad:

1. Crea un proyecto en https://supabase.com/dashboard.
2. En **SQL Editor**, pega y ejecuta todo el archivo `supabase/schema.sql`.
3. En **Project Settings → API**, copia el **Project URL** y la clave **anon/public**.
4. Edita `supabase-config.js` y reemplaza `TU-PROYECTO` y `TU_ANON_KEY`.
5. Publica los cambios en GitHub Pages y abre **Cuenta JAQUE**.

## Seguridad
- La clave `anon/public` puede estar en el navegador; las políticas RLS del SQL son obligatorias.
- Nunca uses ni publiques la clave `service_role`.
- El correo se usa solo para autenticación; el ranking muestra el alias público.
- En Supabase Auth, configura confirmación de correo y límites de registro.
- Las solicitudes de amistad solo pueden crearlas desde la cuenta autenticada y solo el destinatario puede responderlas.

## Estado de esta primera entrega
- Inicio y cierre de sesión con Supabase Auth.
- Perfil público y sincronización de Elo/estadísticas locales.
- Ranking global (hasta 20 jugadores).
- Solicitudes de amistad y aceptación.
- Tablas y políticas RLS para perfiles, solicitudes e historial.

## Pendiente para la siguiente etapa
- Autoridad de servidor para resultados competitivos y cálculo Elo (no confiar en el navegador).
- Migrar el emparejamiento P2P a salas respaldadas por servidor.
- Guardar PGN/FEN y resultados verificados.
- Chat, presencia y notificaciones en tiempo real.
- Motor de ajedrez Stockfish y análisis de posiciones.

La clasificación actual de partidas aún se calcula en el cliente y no debe considerarse un ranking anti-trampas hasta implementar validación de servidor.


## Migración de seguridad adicional

Después de ejecutar `supabase/migrations/20261210_secure_profiles.sql`, ejecuta también `supabase/migrations/20261210_lock_match_writes.sql` en **Supabase → SQL Editor**. Esta migración impide que el navegador cree o modifique registros del historial de partidas. El historial de resultados verificados permanecerá desactivado hasta que exista una función de servidor confiable.

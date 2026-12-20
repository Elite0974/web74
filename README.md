# Launcher 74 — descarga

Versión de prueba de Launcher 74, un launcher de Minecraft personalizado.

**[Descargar para Windows](https://github.com/Elite0974/web74/releases/latest/download/Launcher-74-setup-1.0.1.exe)** · [Página web](https://elite0974.github.io/web74/)

El instalador no tiene firma digital, así que Windows puede mostrar un aviso al abrirlo.

Basado en [Helios Launcher](https://github.com/dscalzi/HeliosLauncher) (licencia MIT, ver `LICENSE.txt`).

No es un producto oficial de Minecraft ni está asociado con Mojang o Microsoft.

## Cuentas y pedidos

La página usa Supabase para el registro, los perfiles y los pedidos.

1. Crear un proyecto en https://supabase.com.
2. En **SQL Editor**, pegar y ejecutar `supabase/esquema.sql`.
3. En **Authentication > URL Configuration**, poner `https://elite0974.github.io/web74/cuenta.html` como Site URL.
4. Copiar la URL del proyecto y la clave **publishable** en `js/config.js`. Nunca la clave `secret` / `service_role`.

Para confirmar un pago: en **Table Editor > orders**, cambiar `status` a `pagado`. Los launchers e instancias entregados se cargan en las tablas `launchers` e `instances`.

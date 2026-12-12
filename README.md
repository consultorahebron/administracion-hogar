# Administración del Hogar
FINANZAS FLIA. CHAYANA

## Prueba sin contraseña

En Render elige New → Web Service y conecta este repositorio en main. Selecciona Node, Build Command **npm test**, Start Command **npm start** y Health Check Path **/health**. Deja Root Directory vacío. Sin variables de Supabase el servicio inicia directamente en modo de prueba. También puedes definir DEMO_MODE=true. El Blueprint también activa la prueba sin pedir claves.

La prueba abre una caja vacía. Cada navegador guarda su propia copia en IndexedDB en la misma dirección HTTPS. Nadie recibe tus registros en el servidor. Evita datos reales en la prueba. Usa una ventana normal y descarga respaldos. Al cambiar de modo, de dirección o de dispositivo puedes transferir registros mediante un respaldo JSON.

## Activar la caja privada

Para usar Supabase establece **DEMO_MODE=false** en Render y configura ambas variables indicadas abajo. La visibilidad del repositorio no controla el acceso a la aplicación.

Una caja familiar compartida por cuentas autorizadas. Node.js 24 sirve la interfaz y comunica las peticiones con Supabase Auth y PostgreSQL. Usa módulos integrados y no requiere instalar dependencias. Los registros y el logo quedan en Supabase. El servidor no guarda archivos de datos en Render.

## 1. Preparar Supabase

1. Crea un proyecto dedicado en [Supabase](https://supabase.com/dashboard). En SQL Editor ejecuta todo el archivo database.sql. Puedes repetirlo sin reiniciar el saldo.
2. En Authentication desactiva el registro público. En Users crea una cuenta de correo y contraseña para cada persona que tendrá acceso, con el correo confirmado. No compartas contraseñas.
3. En SQL Editor sustituye el correo de ejemplo por el de la cuenta creada y ejecuta lo siguiente para cada miembro.

```sql
insert into public.hogar_miembros(usuario)
select id from auth.users where lower(email)=lower('correo@ejemplo.com')
on conflict do nothing;

select count(*) as miembros from public.hogar_miembros;
```

El número debe coincidir con las cuentas autorizadas. Todos los miembros pueden leer y modificar la misma caja. Para revocar el acceso elimina la fila del usuario de hogar_miembros.
4. En Connect o Settings copia la URL del proyecto y su clave publicable (sb_publishable_...). La API de datos debe estar habilitada para public. No uses una clave secreta, service_role ni la contraseña de PostgreSQL.

## 2. Crear el servicio

En [Render](https://dashboard.render.com/) selecciona New → Web Service, conecta GitHub y autoriza el repositorio. Usa estos valores si haces la configuración manual.

| Campo | Valor |
| --- | --- |
| Branch | main |
| Root Directory | Dejar vacío si package.json está en la raíz |
| Runtime | Node |
| Build Command | npm test |
| Start Command | npm start |
| Health Check Path | /health |
| SUPABASE_URL | https://TU-PROYECTO.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | La clave publicable del paso 1 |

También puedes elegir New → Blueprint y conectar el mismo repositorio. render.yaml activa la prueba. Para la caja privada elimina DEMO_MODE=true del Blueprint o cámbialo a false y añade ambas variables en Render. Elige uno de los dos métodos. No configures PORT manualmente. El plan gratuito puede tardar en responder al volver de la inactividad. El endpoint de salud comprueba el formato de la configuración. Prueba también el inicio de sesión para verificar la base.

## 3. Primer acceso y migración

- Abre la dirección HTTPS del servicio. Inicia sesión. El emblema predeterminado es público. Pulsa el emblema para seleccionar un PNG personalizado de hasta 4 MB. La foto original del cuaderno queda en el HTML local.
- El proyecto empieza en cero. Para importar movimientos abre el archivo anterior en el navegador donde aún aparezcan, descarga el respaldo JSON y usa Restaurar respaldo en el servicio. Restaurar reemplaza los datos compartidos. Hazlo una sola vez. No hay recuperación automática de datos que ya no existan en el celular.
- Prueba con un importe pequeño, espera la confirmación de guardado y verifica el movimiento desde otro navegador con una cuenta autorizada. Bórralo después de comprobarlo.
- Usa Actualizar datos antes de editar desde otro dispositivo. El sistema guarda el libro completo y rechaza escrituras de versiones antiguas. No combina cambios en tiempo real. Si hay conflicto, descarga el respaldo pendiente, recarga y vuelve a introducir tus cambios. Evita restaurar un respaldo antiguo sobre datos nuevos.
- Si caduca la sesión, vuelve a entrar. En caso de fallo de red, conserva la pestaña abierta y reintenta. No cierres mientras haya cambios pendientes. Guarda respaldos JSON privados periódicamente. El servidor limita las solicitudes a 6 MB.

## Desarrollo

Con Node 24 ejecuta npm test. Para iniciar en localhost copia .env.example a .env con tus valores y ejecuta node --env-file=.env server.js. Usa HTTPS en producción. Las pruebas locales simulan Supabase.

[Render Web Services](https://render.com/docs/web-services) · [Claves de Supabase](https://supabase.com/docs/guides/api/api-keys) · [Seguridad por fila](https://supabase.com/docs/guides/database/postgres/row-level-security)
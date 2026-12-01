# Mi Dulce Pedido

Aplicación web académica para registrar pedidos, consultar su estado y organizar la producción de la pastelería Dulce Rocío. Las pruebas y demostraciones utilizan exclusivamente datos ficticios.

## Requisitos
- Node.js 18 o superior
- npm

## Instalación y ejecución
Desde una terminal, ingresar a la carpeta `backend` y ejecutar:

```bash
cd backend
npm install
node server.js
```

Abrir `http://localhost:3000` en el navegador. La aplicación sirve el contenido de `frontend/` y expone la API bajo `/api/pedidos`.

## Pruebas automáticas
Dentro de `backend/`, ejecutar:

```bash
npm test
```

Las pruebas utilizan un archivo JSON temporal y datos ficticios. No modifican el archivo de datos entregado.

## Rutas REST
| Método | Ruta | Función | Respuestas principales |
|---|---|---|---|
| POST | `/api/pedidos` | Registrar un pedido | 201, 400 |
| GET | `/api/pedidos/:codigo` | Consultar estado y fecha | 200, 404 |
| GET | `/api/pedidos` | Listar pedidos ordenados por fecha | 200 |
| POST | `/api/pedidos/:codigo/estado` | Actualizar estado | 200, 400, 404 |

Ejemplo JSON para `POST /api/pedidos`:

```json
{
  "nombre": "Cliente Prueba 1",
  "contacto": "123456789",
  "producto": "Torta",
  "sabor": "Chocolate",
  "tamano": "Mediano (12 porciones)",
  "fechaEntrega": "2027-01-10",
  "dedicatoria": "Feliz cumpleaños",
  "consentimiento": true
}
```

## Estructura
```text
proyecto-integrador-web/
├── frontend/
│   ├── index.html
│   ├── css/styles.css
│   └── js/main.js
├── backend/
│   ├── server.js
│   ├── routes/pedidos.js
│   ├── lib/pedidos.js
│   ├── data/pedidos.json
│   ├── test/api.test.js
│   └── package.json
└── README.md
```

## Alcance y límites
- No incluye base de datos, autenticación, pagos ni despliegue en producción.
- El panel del personal es una demostración local; no debe publicarse en internet sin controles de acceso.
- La interfaz utiliza CSS propio; las fuentes tipográficas externas son opcionales y, si no hay conexión, se mostrarán fuentes de respaldo.
- El almacenamiento JSON local es apropiado para el prototipo académico, no para escrituras simultáneas de múltiples usuarios.

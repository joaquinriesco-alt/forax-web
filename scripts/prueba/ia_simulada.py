"""Imita la API de Anthropic para las pruebas del radar (no sale a internet).

    python3 scripts/prueba/ia_simulada.py 8766 /tmp/ia-pedidos.jsonl

Guarda cada pedido en el archivo (una línea JSON por pedido) y responde un borrador fijo.
Exige la clave "clave-de-prueba" en x-api-key, como la API real exige una clave válida.
"""
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

PUERTO = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
REGISTRO = sys.argv[2] if len(sys.argv) > 2 else '/tmp/ia-pedidos.jsonl'


class Manejador(BaseHTTPRequestHandler):
    def do_POST(self):
        largo = int(self.headers.get('content-length') or 0)
        cuerpo = json.loads(self.rfile.read(largo) or b'{}')
        with open(REGISTRO, 'a', encoding='utf-8') as f:
            f.write(json.dumps({'ruta': self.path, 'clave': self.headers.get('x-api-key'), 'version': self.headers.get('anthropic-version'), 'cuerpo': cuerpo}, ensure_ascii=False) + '\n')
        if self.headers.get('x-api-key') != 'clave-de-prueba':
            return self.responder(401, {'type': 'error', 'error': {'type': 'authentication_error', 'message': 'invalid x-api-key'}})
        pedido = cuerpo['messages'][0]['content']
        if 'Invitación:' in pedido:
            texto = 'Invitación:\nHola [nombre], vi la nota de Cannon Home sobre sus nuevas tiendas. Hacemos habilitaciones de locales.\n\nMensaje:\nGracias por aceptar. Hicimos **locales** parecidos. ¿Tienes 20 minutos?'
        elif 'mail en frío' in pedido:
            texto = 'Asunto: Sus próximas aperturas\n\nHola [nombre], vi la nota.\n\nJoaquín Riesco\nGerente Comercial, Forax\nforax.cl'
        else:
            texto = 'Borrador simulado para: ' + pedido.splitlines()[1][:60]
        # "CORTADO" en el pedido imita una respuesta que llegó al tope de salida.
        fin = 'max_tokens' if 'CORTADO' in pedido else 'end_turn'
        self.responder(200, {'id': 'msg_prueba', 'type': 'message', 'role': 'assistant', 'model': cuerpo.get('model'), 'stop_reason': fin, 'usage': {'input_tokens': 4000, 'output_tokens': 300}, 'content': [{'type': 'text', 'text': texto}]})

    def responder(self, estado, datos):
        b = json.dumps(datos).encode()
        self.send_response(estado)
        self.send_header('content-type', 'application/json')
        self.send_header('content-length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def log_message(self, *a):
        pass


HTTPServer(('127.0.0.1', PUERTO), Manejador).serve_forever()

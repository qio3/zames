# Ненастоящий Android TV для проверки core/cast.py: виден по mDNS, принимает запуск DashCast и печатает адрес, который ему велели открыть.
# python test/faketv.py [порт] [--mdns]   -> строки «LOAD http://…»
import json, os, socket, ssl, struct, subprocess, sys, tempfile, threading, uuid
from pychromecast.generated.cast_channel_pb2 import CastMessage
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8009; app = None
R, C, H, D = 'urn:x-cast:com.google.cast.receiver', 'urn:x-cast:com.google.cast.tp.connection', 'urn:x-cast:com.google.cast.tp.heartbeat', 'urn:x-cast:com.madmod.dashcast'

def serve(s):
    global app
    def send(ns, o, m): b = CastMessage(protocol_version=0, source_id=m.destination_id, destination_id=m.source_id, namespace=ns, payload_type=0, payload_utf8=json.dumps(o)).SerializeToString(); s.sendall(struct.pack('>I', len(b)) + b)
    def read(n):
        b = b''
        while len(b) < n:
            x = s.recv(n - len(b))
            if not x: raise EOFError
            b += x
        return b
    try:
        while True:
            m = CastMessage(); m.ParseFromString(read(struct.unpack('>I', read(4))[0])); o = json.loads(m.payload_utf8 or '{}'); t = o.get('type')
            if m.namespace == H and t == 'PING': send(H, {'type': 'PONG'}, m)
            elif m.namespace == R:
                if t == 'LAUNCH': app = {'appId': o['appId'], 'displayName': 'DashCast', 'namespaces': [{'name': D}], 'sessionId': 's1', 'transportId': 't1', 'statusText': '', 'isIdleScreen': False}; print('LAUNCH', o['appId'])
                if t == 'STOP': app = None; print('STOP')
                send(R, {'type': 'RECEIVER_STATUS', 'requestId': o.get('requestId', 0), 'status': {'applications': [app] if app else [], 'volume': {'level': 1, 'muted': False}, 'isActiveInput': True, 'isStandBy': False}}, m)
            elif m.namespace == D: print('LOAD', o.get('url'))
    except (EOFError, OSError): pass

if '--mdns' in sys.argv:
    from zeroconf import ServiceInfo, Zeroconf
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('1.1.1.1', 9)); ip = s.getsockname()[0]; s.close(); zc = Zeroconf(); T = '_googlecast._tcp.local.'
    for name, model, port in (('Проверочный телевизор', 'Smart TV Pro', PORT), ('Кухня', 'Google Nest Hub', PORT + 1)):
        u = uuid.uuid5(uuid.NAMESPACE_DNS, model); zc.register_service(ServiceInfo(T, f'{model.replace(" ", "-")}-{u.hex}.{T}', port, addresses=[socket.inet_aton(ip)], properties={'id': u.hex, 'md': model, 'fn': name, 'ca': '4101', 've': '05'}, server=f'{u}.local.'))
d = tempfile.mkdtemp(); k, c = os.path.join(d, 'k.pem'), os.path.join(d, 'c.pem'); cnf = os.path.join(d, 'o.cnf'); open(cnf, 'w').write('[req]\ndistinguished_name=dn\n[dn]\n')
subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '2', '-subj', '/CN=tv', '-config', cnf], check=True, capture_output=True)
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); ctx.load_cert_chain(c, k); L = socket.socket(); L.bind(('0.0.0.0' if '--mdns' in sys.argv else '127.0.0.1', PORT)); L.listen(); print('READY')
while True:
    s, _ = L.accept()
    try: threading.Thread(target=serve, args=(ctx.wrap_socket(s, server_side=True),), daemon=True).start()
    except (OSError, ssl.SSLError): s.close()

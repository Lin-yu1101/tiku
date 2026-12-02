/* Python runner for the browser: Pyodide inside a worker. */
importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.0/full/pyodide.js');

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.0/full/';
const pyodideReady = loadPyodide({ indexURL: PYODIDE_URL });

pyodideReady.then(() => {
  self.postMessage({ type: 'ready' });
}).catch((err) => {
  self.postMessage({ type: 'load-error', error: String(err) });
});

self.onmessage = async (e) => {
  const { id, code, stdin } = e.data || {};
  try {
    const py = await pyodideReady;
    const payload = JSON.stringify({ code: String(code || ''), stdin: String(stdin || '') });
    const result = await py.runPythonAsync(`
import sys, io, json, traceback
_payload = json.loads(${JSON.stringify(payload)})
_code = _payload['code']
_stdin = _payload['stdin']
sys.stdin = io.StringIO(_stdin)
sys.stdout = io.StringIO()
sys.stderr = io.StringIO()
_ok = True
try:
    exec(compile(_code, '<submission>', 'exec'), {'__name__': '__main__'})
except Exception:
    _ok = False
    traceback.print_exc()
_out = sys.stdout.getvalue()
_err = sys.stderr.getvalue()
json.dumps({'ok': _ok, 'out': _out, 'err': _err}, ensure_ascii=False)
`);
    self.postMessage({ id, result: JSON.parse(result) });
  } catch (err) {
    self.postMessage({ id, result: { ok: false, out: '', err: String(err) } });
  }
};

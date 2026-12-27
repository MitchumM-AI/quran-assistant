import json, os, base64, time, numpy as np
from fastembed import TextEmbedding

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC  = os.path.join(ROOT, 'data', 'quran.json')
OUT  = os.path.join(ROOT, 'docs', 'embeddings.json')

d = json.load(open(SRC, encoding='utf-8'))
print('verses:', len(d))

# Embedding INPUT text per verse: surah name + meaning + translation.
# This is ONLY the vector's basis for semantic matching.
# The displayed verse text is NEVER taken from here — the app renders
# arabic+translation straight from quran.json by reference.
texts = [f"{a['surah']} ({a['surah_meaning']}). {a['translation']}" for a in d]
refs  = [f"{a['surah_number']}:{a['ayah_number']}" for a in d]

MODEL = "sentence-transformers/all-MiniLM-L6-v2"   # same ONNX weights as Transformers.js Xenova port
print('loading model', MODEL, '(downloads on first run)...')
t0 = time.time()
emb_model = TextEmbedding(model_name=MODEL)
print(f'model ready in {time.time()-t0:.0f}s')

print('embedding 6236 verses...')
t0 = time.time()
vecs = np.array(list(emb_model.embed(texts, batch_size=256)), dtype=np.float32)
# L2-normalize so dot product == cosine similarity
vecs /= np.linalg.norm(vecs, axis=1, keepdims=True) + 1e-9
print(f'embedded in {time.time()-t0:.0f}s, shape {vecs.shape}')

# int8 quantization: normalized floats in [-1,1] -> [-127,127]
q = np.clip(np.round(vecs * 127), -127, 127).astype(np.int8)

payload = {
    "model": "Xenova/all-MiniLM-L6-v2",
    "dims": int(vecs.shape[1]),
    "count": int(vecs.shape[0]),
    "quant": "int8",
    "scale": 127.0,
    "refs": refs,
    "vectors_b64": base64.b64encode(q.tobytes()).decode('ascii'),
}
json.dump(payload, open(OUT, 'w'))
print('wrote', OUT, f'{os.path.getsize(OUT)/1024/1024:.2f} MB')

# sanity: dequantize and test a few queries
V = (q.astype(np.float32) / 127.0)
def top(qtext, k=5):
    qv = np.array(list(emb_model.embed([qtext]))[0], dtype=np.float32)
    qv /= np.linalg.norm(qv) + 1e-9
    sims = V @ qv
    idx = np.argsort(-sims)[:k]
    print(f'\nQ: {qtext}')
    for i in idx:
        print(f'  {refs[i]:8s} {sims[i]:.3f}  {d[i]["translation"][:64]}')

for qq in ["how can I be a good parent",
           "dealing with a difficult boss at work",
           "I feel anxious and worried about the future",
           "coping with the death of a loved one",
           "how to forgive someone who wronged me"]:
    top(qq)

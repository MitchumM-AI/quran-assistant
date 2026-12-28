import json, os, base64, time
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

ROOT  = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MDIR  = os.path.join(ROOT, 'docs/vendor/models/Xenova/all-MiniLM-L6-v2')
SRC   = os.path.join(ROOT, 'data/quran.json')
OUT   = os.path.join(ROOT, 'docs/vendor/verse-embeddings.json')

d = json.load(open(SRC, encoding='utf-8'))
print('verses:', len(d))

tok = Tokenizer.from_file(os.path.join(MDIR, 'tokenizer.json'))
tok.enable_truncation(max_length=256)
tok.enable_padding()  # dynamic per-batch padding

sess = ort.InferenceSession(os.path.join(MDIR, 'onnx/model_quantized.onnx'),
                            providers=['CPUExecutionProvider'])
inputs = {i.name for i in sess.get_inputs()}
print('model inputs:', inputs)

# EMBEDDING INPUT ONLY (never shown): surah + meaning + translation — matches semantic.js
texts = [f"{a['surah']} ({a['surah_meaning']}). {a['translation']}" for a in d]
refs  = [f"{a['surah_number']}:{a['ayah_number']}" for a in d]

def embed_batch(batch_texts):
    encs = tok.encode_batch(batch_texts)
    ids  = np.array([e.ids for e in encs], dtype=np.int64)
    mask = np.array([e.attention_mask for e in encs], dtype=np.int64)
    feed = {'input_ids': ids, 'attention_mask': mask}
    if 'token_type_ids' in inputs:
        feed['token_type_ids'] = np.zeros_like(ids)
    out = sess.run(None, feed)[0]            # [B, T, H] token embeddings
    # mean pooling over tokens with attention mask
    m = mask[:, :, None].astype(np.float32)
    summed = (out * m).sum(axis=1)
    counts = np.clip(m.sum(axis=1), 1e-9, None)
    emb = summed / counts
    # L2 normalize
    emb = emb / (np.linalg.norm(emb, axis=1, keepdims=True) + 1e-9)
    return emb.astype(np.float32)

print('embedding...')
t0 = time.time()
B = 64
vecs = []
for i in range(0, len(texts), B):
    vecs.append(embed_batch(texts[i:i+B]))
    if i % 1024 == 0: print(f'  {i}/{len(texts)}')
V = np.concatenate(vecs, axis=0)
print(f'done in {time.time()-t0:.0f}s, shape {V.shape}')

# int8 quantize (same scheme as the app: *127, clamp)
Q = np.clip(np.round(V*127), -127, 127).astype(np.int8)
payload = {
  "model": "Xenova/all-MiniLM-L6-v2",
  "dims": int(V.shape[1]),
  "count": int(V.shape[0]),
  "quant": "int8",
  "refs": refs,
  "vectors_b64": base64.b64encode(Q.tobytes()).decode('ascii')
}
json.dump(payload, open(OUT,'w'))
print('wrote', OUT, f'{os.path.getsize(OUT)/1024/1024:.2f} MB')

# sanity check
qv = embed_batch(["how can I be a good parent to my children"])[0]
sims = (Q.astype(np.float32)/127.0) @ qv
top = np.argsort(-sims)[:5]
print("\n'good parent' ->", [(refs[i], round(float(sims[i]),3)) for i in top])

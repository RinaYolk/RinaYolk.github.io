import io, os, re, base64, urllib.request, zipfile

URL = "https://aka.doubaocdn.com/s/8AkVpjJP9q"

data = urllib.request.urlopen(URL, timeout=180).read()
z = zipfile.ZipFile(io.BytesIO(data))
s = z.read("index.html").decode("utf-8")

os.makedirs("assets", exist_ok=True)
pat = re.compile(r'<script id="asset-([A-Za-z0-9]+)" type="application/octet-stream">([A-Za-z0-9+/=\s]+)</script>')
ms = list(pat.finditer(s))
assert len(ms) == 6, f"expected 6 embedded assets, got {len(ms)}"
for m in ms:
    name = m.group(1)
    raw = base64.b64decode(re.sub(r"\s", "", m.group(2)))
    with open(f"assets/{name}.bin", "wb") as f:
        f.write(raw)
    s = s.replace(m.group(0), "", 1)

old = """async function unpackLocal(id){
 const s=atob(document.getElementById('asset-'+id).textContent.trim()),bytes=new Uint8Array(s.length);
 for(let j=0;j<s.length;j++)bytes[j]=s.charCodeAt(j);
 const compressed=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(compressed).arrayBuffer();
}"""
new = """async function unpackLocal(id){
 const res=await fetch('assets/'+id+'.bin');
 if(!res.ok)throw new Error('加载资源失败 '+id+' '+res.status);
 const bytes=await res.arrayBuffer();
 const compressed=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(compressed).arrayBuffer();
}"""
assert old in s, "unpackLocal not found"
s = s.replace(old, new, 1)

with open("index.html", "w", encoding="utf-8") as f:
    f.write(s)
print("index.html", len(s), "bytes")

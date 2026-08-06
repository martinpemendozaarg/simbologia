/* Service worker do Portal de Simbologia Militar — versão 3.

   Estratégia:
   - A PÁGINA (navegação/documento): rede primeiro, cache como reserva.
     Assim, com internet o aparelho recebe sempre a versão mais nova; sem
     internet, abre a última cópia guardada. Isto evita ficar preso a uma
     versão antiga.
   - Os demais arquivos (ícones, manifesto): cache primeiro, com atualização
     em segundo plano.

   Ao publicar uma nova versão, incremente CACHE (v3 -> v4 -> ...). */
var CACHE = "simbologia-v3";
var ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", function(ev){
  ev.waitUntil(
    caches.open(CACHE).then(function(c){
      return c.addAll(ARQUIVOS);
    }).then(function(){
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function(ev){
  ev.waitUntil(
    caches.keys().then(function(nomes){
      return Promise.all(nomes.map(function(n){
        if (n !== CACHE) return caches.delete(n);
      }));
    }).then(function(){
      return self.clients.claim();
    })
  );
});

function ehPagina(req){
  return req.mode === "navigate" ||
         req.destination === "document" ||
         (req.headers.get("accept") || "").indexOf("text/html") > -1;
}

self.addEventListener("fetch", function(ev){
  var req = ev.request;
  if (req.method !== "GET") return;

  if (ehPagina(req)){
    /* rede primeiro: garante que a atualização chegue ao aparelho */
    ev.respondWith(
      fetch(req).then(function(rede){
        if (rede && rede.status === 200){
          var copia = rede.clone();
          caches.open(CACHE).then(function(c){ c.put("./index.html", copia); });
        }
        return rede;
      }).catch(function(){
        return caches.match("./index.html").then(function(r){
          return r || caches.match("./");
        });
      })
    );
    return;
  }

  /* demais arquivos: cache primeiro */
  ev.respondWith(
    caches.match(req).then(function(resposta){
      var busca = fetch(req).then(function(rede){
        if (rede && rede.status === 200 && rede.type === "basic"){
          var copia = rede.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copia); });
        }
        return rede;
      }).catch(function(){ return resposta; });
      return resposta || busca;
    })
  );
});

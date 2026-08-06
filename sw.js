/* Service worker do Portal de Simbologia Militar.
   Guarda a aplicação em cache para funcionar sem conexão.
   IMPORTANTE: ao publicar uma nova versão da página, incremente CACHE
   (v1 -> v2 -> v3...) para que os aparelhos baixem a atualização. */
var CACHE = "simbologia-v2";
var ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

/* Instalação: baixa e guarda tudo o que a aplicação precisa. */
self.addEventListener("install", function(ev){
  ev.waitUntil(
    caches.open(CACHE).then(function(c){
      return c.addAll(ARQUIVOS);
    }).then(function(){
      return self.skipWaiting();
    })
  );
});

/* Ativação: apaga versões antigas do cache. */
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

/* Estratégia: cache primeiro (funciona offline); se houver rede, atualiza
   a cópia guardada em segundo plano. */
self.addEventListener("fetch", function(ev){
  if (ev.request.method !== "GET") return;
  ev.respondWith(
    caches.match(ev.request).then(function(resposta){
      var busca = fetch(ev.request).then(function(rede){
        if (rede && rede.status === 200 && rede.type === "basic"){
          var copia = rede.clone();
          caches.open(CACHE).then(function(c){ c.put(ev.request, copia); });
        }
        return rede;
      }).catch(function(){
        return resposta || caches.match("./index.html");
      });
      return resposta || busca;
    })
  );
});

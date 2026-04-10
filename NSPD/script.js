// ============================
// SISTEMA COMPLETO - CHILD CONTROL (GPS REAL + INDIVIDUAL)
// ============================

// ELEMENTOS
const form = document.getElementById("reportForm");
const relatosContainer = document.getElementById("relatosContainer");
const container = document.querySelector(".container");
const telaLogin = document.getElementById("tela-login");

// CONTADORES
const counters = {
  desaparecida: document.getElementById("count-desaparecida"),
  abandono: document.getElementById("count-abandono"),
  encontrada: document.getElementById("count-encontrada"),
  roubada: document.getElementById("count-roubada"),
  morta: document.getElementById("count-morta")
};

// DADOS
let criancas = JSON.parse(localStorage.getItem("criancas")) || [];

// ============================
// LOGIN + CADASTRO
// ============================
const btnLogin = document.getElementById("btnLogin");
const loginNome = document.getElementById("loginNome");
const loginSenha = document.getElementById("loginSenha");
const formLogin = document.getElementById("form-login");
const formCadastro = document.getElementById("form-cadastro");
const abrirCadastro = document.getElementById("abrirCadastro");
const voltarLogin = document.getElementById("voltarLogin");
const btnCadastrar = document.getElementById("btnCadastrar");
const cadNome = document.getElementById("cadNome");
const cadSenha = document.getElementById("cadSenha");
const cadTipo = document.getElementById("cadTipo");

let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [
  { nome: "admin", senha: "Angola2025", tipo: "admin" }
];

abrirCadastro.onclick = () => {
  formLogin.style.display = "none";
  formCadastro.style.display = "block";
};

voltarLogin.onclick = () => {
  formCadastro.style.display = "none";
  formLogin.style.display = "block";
};

btnLogin.onclick = () => {
  const nome = loginNome.value.trim();
  const senha = loginSenha.value.trim();
  const user = usuarios.find(u => u.nome === nome && u.senha === senha);

  if (!user) return alert("❌ Nome ou senha incorretos!");

  telaLogin.style.display = "none";
  container.style.display = "flex";
  inicializarSistema();
};

btnCadastrar.onclick = () => {
  const nome = cadNome.value.trim();
  const senha = cadSenha.value.trim();
  const tipo = cadTipo.value;

  if (!nome || !senha) return alert("⚠️ Preencha todos os campos!");
  if (usuarios.some(u => u.nome === nome)) return alert("⚠️ Usuário já existe!");

  usuarios.push({ nome, senha, tipo });
  localStorage.setItem("usuarios", JSON.stringify(usuarios));
  alert("✅ Conta criada com sucesso!");

  formCadastro.style.display = "none";
  formLogin.style.display = "block";
  cadNome.value = "";
  cadSenha.value = "";
};

// ============================
// INICIALIZAÇÃO
// ============================
function inicializarSistema() {
  renderizarCriancas();
  atualizarEstatisticas();
  initGrafico();
  initMapa();
  iniciarRastreadorIndividual();
  atualizarIA();
}

// ============================
// CADASTRO DE CRIANÇA
// ============================
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const nome = document.getElementById("nome").value.trim();
  const idade = parseInt(document.getElementById("idade").value);
  const status = document.getElementById("status").value;
  const local = document.getElementById("local").value.trim();
  const descricao = document.getElementById("descricao").value.trim();
  const provincia = document.getElementById("provincia").value;
  const telefone = document.getElementById("telefone").value.trim();
  const foto = document.getElementById("foto").files[0];

  if (!nome || !idade || !status || !local || !provincia || !telefone) {
    return alert("⚠️ Preencha todos os campos obrigatórios!");
  }

  if (idade < 0 || idade > 18) {
    return alert("⚠️ A idade deve estar entre 0 e 18 anos!");
  }

  const reader = new FileReader();
  reader.onload = () => {
    const novaCrianca = {
      id: Date.now(),
      nome,
      idade,
      status,
      local,
      provincia,
      descricao,
      telefone,
      foto: reader.result || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23ccc' width='100' height='100'/%3E%3Ctext x='50' y='50' text-anchor='middle' dy='.3em' fill='%23999' font-size='12'%3ESem Foto%3C/text%3E%3C/svg%3E",
      coords: { lat: null, lon: null },
      trilha: [],
      ativo: true,
      dataRegistro: new Date().toISOString()
    };

    criancas.push(novaCrianca);
    localStorage.setItem("criancas", JSON.stringify(criancas));
    atualizarTudo();
    form.reset();
    alert("✅ Criança registrada com sucesso!");
  };

  if (foto) {
    reader.readAsDataURL(foto);
  } else {
    reader.onload();
  }
});

// ============================
// RENDERIZAÇÃO DE CRIANÇAS
// ============================
function renderizarCriancas() {
  relatosContainer.innerHTML = "";

  if (criancas.length === 0) {
    relatosContainer.innerHTML = "<p style='text-align:center; color:#aaa; padding:20px;'>Nenhuma criança registrada</p>";
    return;
  }

  criancas.forEach(c => {
    const div = document.createElement("div");
    div.className = "crianca-card show";
    const statusBadge = `<span style="background: ${getStatusColor(c.status)}; padding: 4px 8px; border-radius: 6px; font-size: 11px; color: #fff;">${c.status}</span>`;

    div.innerHTML = `
      <img src="${c.foto}" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect fill=%22%23ddd%22 width=%22200%22 height=%22200%22/%3E%3C/svg%3E'" alt="${c.nome}">
      <div class="info-contato">📞 ${c.telefone}</div>
      <h3>${c.nome}</h3>
      <small>${c.idade} anos</small>
      <p>${statusBadge}</p>
      <p><strong>Local:</strong> ${c.local}</p>
      <p><strong>Província:</strong> ${c.provincia}</p>
      ${c.coords.lat ? `<p><strong>GPS:</strong> ${c.coords.lat.toFixed(4)}, ${c.coords.lon.toFixed(4)}</p>` : `<p style="color:#ff6666;">GPS não disponível</p>`}
      <button class="btn-apagar" onclick="apagarCrianca(${c.id})">🗑️ Apagar</button>
    `;
    relatosContainer.appendChild(div);
  });
}

function getStatusColor(status) {
  const cores = {
    desaparecida: "#e60000",
    abandono: "#ff6600",
    encontrada: "#00cc66",
    roubada: "#ffcc00",
    morta: "#999"
  };
  return cores[status] || "#666";
}

window.apagarCrianca = function (id) {
  if (!confirm("Tem certeza que deseja apagar este registro?")) return;
  criancas = criancas.filter(c => c.id !== id);
  localStorage.setItem("criancas", JSON.stringify(criancas));
  atualizarTudo();
  alert("✅ Registrado apagado!");
};

function atualizarTudo() {
  renderizarCriancas();
  atualizarEstatisticas();
  atualizarGrafico();
  atualizarMapa();
  atualizarIA();
}

// ============================
// ESTATÍSTICAS + IA
// ============================
function atualizarEstatisticas() {
  const stats = { desaparecida: 0, abandono: 0, encontrada: 0, roubada: 0, morta: 0 };
  criancas.forEach(c => {
    if (stats[c.status] !== undefined) stats[c.status]++;
  });
  Object.keys(stats).forEach(k => {
    if (counters[k]) counters[k].innerText = stats[k];
  });
  return stats;
}

function atualizarIA() {
  const alerta = document.getElementById("alerta-ia");
  if (!alerta) return;

  const s = atualizarEstatisticas();
  let msgs = [];

  if (s.desaparecida > 3) msgs.push("🚨 <strong>ALERTA:</strong> Muitas crianças desaparecidas!");
  if (s.roubada > 2) msgs.push("⚠️ <strong>AVISO:</strong> Casos de roubo aumentaram!");
  if (s.desaparecida === 0 && s.roubada === 0) msgs.push("✅ Situação sob controlo");

  alerta.innerHTML = msgs.join("<br>") || "ℹ️ Sem alertas no momento";
}

// ============================
// GRÁFICO
// ============================
let grafico;

function initGrafico() {
  const ctx = document.getElementById("grafico-status");
  if (!ctx) return;

  grafico = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Desaparecidas", "Abandonadas", "Encontradas", "Roubadas", "Mortas"],
      datasets: [{
        label: "Casos Registados",
        data: [0, 0, 0, 0, 0],
        backgroundColor: ["#e60000", "#ff6600", "#00cc66", "#ffcc00", "#999999"],
        borderColor: ["#ff0000", "#ff8800", "#00dd77", "#ffdd00", "#bbbbbb"],
        borderWidth: 2
      }]
    },
    options: { responsive: true, maintainAspectRatio: true, scales: { y: { beginAtZero: true } } }
  });
}

function atualizarGrafico() {
  if (!grafico) return;
  const s = atualizarEstatisticas();
  grafico.data.datasets[0].data = [s.desaparecida, s.abandono, s.encontrada, s.roubada, s.morta];
  grafico.update();
}

// ============================
// MAPA + GPS REAL
// ============================
let map, markers = {}, watchId = null;

function initMapa() {
  const mapDiv = document.getElementById("map");
  if (!mapDiv) return;

  try {
    map = L.map("map").setView([-11.2027, 17.8739], 6);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: '© OpenStreetMap contributors' }).addTo(map);
    atualizarMapa();
  } catch (e) {
    console.error("Erro ao inicializar mapa:", e);
  }
}

function criarIcone(foto) {
  return L.divIcon({
    html: `<div style="position:relative;"><img src="${foto}" style="width:45px;height:45px;border-radius:50%;border:3px solid #ffcc00;box-shadow:0 0 0 2px #000;"></div>`,
    className: "icon-custom",
    iconSize: [45, 45]
  });
}

function atualizarMapa() {
  if (!map) return;

  Object.values(markers).forEach(m => {
    try { map.removeLayer(m); } catch (e) {}
  });
  markers = {};

  criancas.forEach(c => {
    if (!c.coords || c.coords.lat === null || c.coords.lon === null) return;

    try {
      const icon = criarIcone(c.foto);
      const popup = `
        <div style="text-align:center; padding:10px;">
          <img src="${c.foto}" style="width:80px;height:80px;border-radius:50%;border:3px solid #ffcc00;"><br>
          <strong>${c.nome}</strong><br>
          <small>${c.idade} anos</small><br>
          <span style="background: ${getStatusColor(c.status)}; padding: 4px 8px; border-radius: 6px; color: #fff; font-size: 11px; display: inline-block; margin: 5px 0;">${c.status}</span><br>
          <small>${c.local} - ${c.provincia}</small><br><br>
          <a href="tel:${c.telefone}">📞 Ligar</a><br>
          <a href="https://wa.me/${c.telefone}" target="_blank">💬 WhatsApp</a><br>
          <a href="https://wa.me/${c.telefone}?video=1" target="_blank">🎥 Vídeo</a>
        </div>
      `;

      const marker = L.marker([c.coords.lat, c.coords.lon], { icon }).addTo(map).bindPopup(popup);
      markers[c.id] = marker;

      if (c.trilha && c.trilha.length > 1) {
        L.polyline(c.trilha, { color: "#ffcc00", weight: 2, opacity: 0.7, dashArray: "5,5" }).addTo(map);
      }
    } catch (e) { console.error("Erro ao adicionar marcador:", e); }
  });
}

// ============================
// GPS REAL
// ============================
function obterLocalizacaoReal() {
  if (!navigator.geolocation) { console.warn("Geolocation não suportada"); return; }

  watchId = navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude, accuracy } = position.coords;

      criancas.forEach(crianca => {
        if (crianca.ativo && crianca.coords) {
          crianca.coords.lat = latitude;
          crianca.coords.lon = longitude;
          crianca.coords.accuracy = accuracy;
          crianca.trilha.push([latitude, longitude]);
          if (crianca.trilha.length > 100) crianca.trilha.shift();
        }
      });

      localStorage.setItem("criancas", JSON.stringify(criancas));
      atualizarMapa();
    },
    (error) => { console.warn("Erro ao obter GPS:", error.message); },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

// ============================
// RASTREADOR INDIVIDUAL
// ============================
function iniciarRastreadorIndividual() {
  obterLocalizacaoReal();
  setInterval(() => {
    criancas.forEach(c => { if (c.ativo && c.coords.lat) { localStorage.setItem("criancas", JSON.stringify(criancas)); atualizarMapa(); } });
  }, 5000);
}

// ============================
// FILTROS
// ============================
document.querySelectorAll(".menu-lateral button").forEach(btn => {
  btn.addEventListener("click", (e) => {
    const filtro = e.target.dataset.filter;
    if (filtro === "todos") criancas.forEach(c => c.visible = true);
    else criancas.forEach(c => c.visible = (c.status === filtro));
    renderizarCriancasComFiltro();
  });
});

function renderizarCriancasComFiltro() {
  relatosContainer.innerHTML = "";

  const visiveisCount = criancas.filter(c => c.visible !== false).length;
  if (visiveisCount === 0) { relatosContainer.innerHTML = "<p style='text-align:center; color:#aaa; padding:20px;'>Nenhum resultado encontrado</p>"; return; }

  criancas.filter(c => c.visible !== false).forEach(c => {
    const div = document.createElement("div");
    div.className = "crianca-card show";
    const statusBadge = `<span style="background: ${getStatusColor(c.status)}; padding: 4px 8px; border-radius: 6px; font-size: 11px; color: #fff;">${c.status}</span>`;

    div.innerHTML = `
      <img src="${c.foto}">
      <div class="info-contato">📞 ${c.telefone}</div>
      <h3>${c.nome}</h3>
      <small>${c.idade} anos</small>
      <p>${statusBadge}</p>
      <p><strong>Local:</strong> ${c.local}</p>
      <p><strong>Província:</strong> ${c.provincia}</p>
      ${c.coords.lat ? `<p><strong>GPS:</strong> ${c.coords.lat.toFixed(4)}, ${c.coords.lon.toFixed(4)}</p>` : `<p style="color:#ff6666;">GPS não disponível</p>`}
      <button class="btn-apagar" onclick="apagarCrianca(${c.id})">🗑️ Apagar</button>
    `;
    relatosContainer.appendChild(div);
  });
}

// ============================
// LOAD
// ============================
window.addEventListener("load", () => {
  if (container.style.display === "flex") inicializarSistema();
});

window.addEventListener("beforeunload", () => {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
});
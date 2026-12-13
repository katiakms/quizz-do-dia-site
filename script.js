
async function loadGame(game) {

     if (game === "aconteceu") {
        return loadAconteceuHoje();
    }

    if (game === "ranking") {
        return loadRanking();
    }

    if (game === "perfil") {
        return loadPerfil();
    }

    const gameFiles = {
        cientista: "data/cientistadodia.json",
        descoberta: "data/descobertadodia.json",
        aviao: "data/aviaododia.json"
    };

    const response = await fetch(gameFiles[game]);
    const data = await response.json();

    const today = new Date();
    const day = today.getDate();
    const month = today.getMonth() + 1;
    const weekday = today.getDay();

    const content = document.getElementById("content");

    if (game === "cientista") {

        const item = data.cientistas.find(
            x => x.dia === day && x.mes === month
        );

        content.innerHTML = `
            <h2>${item.nome}</h2>
            <h3>${item.area}</h3>
            <p>${item.contribuicao}</p>
        `;

    } else if (game === "descoberta") {

        const item = data.descobertas.find(
            x => x.dia === day && x.mes === month
        );

        content.innerHTML = `
            <h2>${item.titulo}</h2>
            <p>${item.frase1}</p>
            <p>${item.frase2}</p>
        `;

    } else if (game === "aviao") {

        const category = data.categorias.find(
            x => x.diaSemana === weekday
        );

        const weekIndex = Math.floor((getDayOfYear(today) - 1) / 7);
        const plane = category.avioes[weekIndex % category.avioes.length];

        content.innerHTML = `
            <h2>${plane.nome}</h2>
            <h3>${category.tema}</h3>
            ${plane.curiosidades.map(c => `<p>${c}</p>`).join("")}
        `;

        if (plane.perguntas && plane.perguntas.length > 0) {
            content.appendChild(renderQuiz(plane.perguntas, `${hojeISO()}|${plane.nome}`));
        }

    }

    function shuffle(array) {
        const arr = [...array];

        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }

        return arr;
    }

    function renderQuiz(perguntas, idBase) {

        const quiz = document.createElement("div");
        quiz.className = "quiz";

        const titulo = document.createElement("h3");
        titulo.textContent = "🧠 Quiz";
        quiz.appendChild(titulo);

        if (!jogadorAtual()) {
            const aviso = document.createElement("p");
            aviso.className = "nota";
            aviso.textContent = "Digite seu nome lá em cima para suas respostas valerem no ranking.";
            quiz.appendChild(aviso);
        }

        perguntas.forEach((q, index) => {

            const id = `${idBase}|${index}`;

            const bloco = document.createElement("div");
            bloco.className = "quiz-pergunta";

            const enunciado = document.createElement("p");
            enunciado.className = "quiz-enunciado";
            enunciado.textContent = `${index + 1}. ${q.pergunta}`;
            bloco.appendChild(enunciado);

            const feedback = document.createElement("p");
            feedback.className = "quiz-feedback";

            function marcar(escolhida) {
                bloco.querySelectorAll(".opcao").forEach(b => {
                    b.disabled = true;
                    if (b.textContent === q.correta) {
                        b.classList.add("correta");
                    } else if (b.textContent === escolhida) {
                        b.classList.add("errada");
                    }
                });
                feedback.textContent = escolhida === q.correta
                    ? "✅ Acertou!"
                    : "❌ Não foi dessa vez.";
            }

            shuffle([q.correta, ...q.erradas]).forEach(texto => {
                const btn = document.createElement("button");
                btn.className = "opcao";
                btn.textContent = texto;

                btn.addEventListener("click", () => {
                    registrarResposta(id, texto, texto === q.correta, q.pergunta, q.correta);
                    marcar(texto);
                });

                bloco.appendChild(btn);
            });

            bloco.appendChild(feedback);

            const salva = respostaSalva(id);
            if (salva) {
                marcar(salva.escolha);
            }

            quiz.appendChild(bloco);
        });

        return quiz;
    }

    function getDayOfYear(date) {
        const start = Date.UTC(date.getFullYear(), 0, 1);
        const current = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
        return Math.floor((current - start) / 86400000) + 1;
    }
    
}

const PALAVRAS_DESTAQUE = /\b(aviao|avioes|aviacao|aviador|aviadora|aeronave|aeronaves|voo|voos|aeroporto|aeroportos|helicoptero|dirigivel|zeppelin|jato|boeing|airbus|aereo|aerea|aereos|aereas|aeroespacial|espacial|espaciais|astronauta|astronautas|cosmonauta|cosmonautas|foguete|foguetes|satelite|satelites|orbita|orbital|lunar|nasa|apollo|soyuz|sputnik|shuttle)\b/;

function semAcento(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function ehAviacaoOuEspaco(evento) {
    const textoEvento = semAcento(evento.text || "");
    const textoPaginas = (evento.pages || [])
        .map(p => semAcento((p.titles?.normalized || "") + " " + (p.extract || "")))
        .join(" ");
    return PALAVRAS_DESTAQUE.test(textoEvento + " " + textoPaginas);
}

async function loadAconteceuHoje() {

    const content = document.getElementById("content");
    content.innerHTML = "<p>Buscando fatos de hoje...</p>";

    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");

    try {
        const response = await fetch(
            `https://api.wikimedia.org/feed/v1/wikipedia/pt/onthisday/all/${mm}/${dd}`
        );
        if (!response.ok) throw new Error(`Erro ${response.status}`);

        const data = await response.json();

        const ordenar = lista => [...(lista || [])].sort((a, b) => a.year - b.year);

        const categorias = {
            events: { rotulo: "📰 Acontecimentos", todos: ordenar(data.events) },
            births: { rotulo: "🎂 Nascimentos", todos: ordenar(data.births) },
            deaths: { rotulo: "🕯️ Mortes", todos: ordenar(data.deaths) }
        };

        Object.values(categorias).forEach(c => {
            c.destaques = c.todos.filter(ehAviacaoOuEspaco);
        });

        const POR_PAGINA = 10;
        let categoriaAtual = "events";
        let filtro = "destaques";
        let mostrados = 0;
        let itensAtuais = [];

        content.innerHTML = "";

        const titulo = document.createElement("h2");
        titulo.textContent = "📅 Aconteceu hoje";
        content.appendChild(titulo);

        const subtitulo = document.createElement("h3");
        subtitulo.textContent = `${dd}/${mm}`;
        content.appendChild(subtitulo);

        // Abas de categoria
        const abasCategoria = document.createElement("div");
        abasCategoria.className = "abas";
        const botoesCategoria = {};

        Object.entries(categorias).forEach(([chave, cat]) => {
            const btn = document.createElement("button");
            btn.className = "aba";
            btn.textContent = `${cat.rotulo} (${cat.todos.length})`;
            btn.addEventListener("click", () => {
                categoriaAtual = chave;
                atualizar();
            });
            botoesCategoria[chave] = btn;
            abasCategoria.appendChild(btn);
        });
        content.appendChild(abasCategoria);

        // Abas de filtro
        const abasFiltro = document.createElement("div");
        abasFiltro.className = "abas filtros";

        const abaDestaques = document.createElement("button");
        abaDestaques.className = "aba";
        abaDestaques.addEventListener("click", () => {
            filtro = "destaques";
            atualizar();
        });

        const abaTodos = document.createElement("button");
        abaTodos.className = "aba";
        abaTodos.addEventListener("click", () => {
            filtro = "todos";
            atualizar();
        });

        abasFiltro.appendChild(abaDestaques);
        abasFiltro.appendChild(abaTodos);
        content.appendChild(abasFiltro);

        const nota = document.createElement("p");
        nota.className = "nota";
        content.appendChild(nota);

        const lista = document.createElement("div");
        content.appendChild(lista);

        const botaoMais = document.createElement("button");
        botaoMais.className = "ver-mais";
        botaoMais.textContent = "Ver mais";
        botaoMais.addEventListener("click", mostrarMais);
        content.appendChild(botaoMais);

        const credito = document.createElement("p");
        credito.className = "credito";
        credito.textContent = "Fonte: Wikipédia (licença CC BY-SA).";
        content.appendChild(credito);

        function mostrarMais() {
            itensAtuais.slice(mostrados, mostrados + POR_PAGINA).forEach(item => {
                lista.appendChild(criarEvento(item));
            });
            mostrados += POR_PAGINA;
            botaoMais.style.display = mostrados >= itensAtuais.length ? "none" : "block";
        }

        function atualizar() {
            const cat = categorias[categoriaAtual];
            const semDestaques = cat.destaques.length === 0;
            const usandoDestaques = filtro === "destaques" && !semDestaques;

            itensAtuais = usandoDestaques ? cat.destaques : cat.todos;

            Object.entries(botoesCategoria).forEach(([chave, btn]) => {
                btn.classList.toggle("ativa", chave === categoriaAtual);
            });

            abaDestaques.textContent = `✈️🚀 Aviação e espaço (${cat.destaques.length})`;
            abaDestaques.disabled = semDestaques;
            abaDestaques.classList.toggle("ativa", usandoDestaques);

            abaTodos.textContent = `Todos (${cat.todos.length})`;
            abaTodos.classList.toggle("ativa", !usandoDestaques);

            if (cat.todos.length === 0) {
                nota.textContent = "Nada encontrado nessa categoria para hoje.";
                nota.style.display = "block";
            } else if (semDestaques) {
                nota.textContent = "Nada de aviação ou espaço nessa categoria hoje. Mostrando todos:";
                nota.style.display = "block";
            } else {
                nota.style.display = "none";
            }

            lista.innerHTML = "";
            mostrados = 0;
            mostrarMais();
        }

        atualizar();

    } catch (erro) {
        content.innerHTML = "<p>Não consegui buscar os fatos de hoje. Tente de novo em instantes.</p>";
        console.error(erro);
    }
}

function criarEvento(evento) {

    const bloco = document.createElement("div");
    bloco.className = "evento";

    const texto = document.createElement("p");
    const ano = document.createElement("strong");
    ano.textContent = `${evento.year} `;
    texto.appendChild(ano);
    texto.appendChild(document.createTextNode(`— ${evento.text}`));
    bloco.appendChild(texto);

    const link = evento.pages?.[0]?.content_urls?.desktop?.page;
    if (link) {
        const a = document.createElement("a");
        a.href = link;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = "Ler na Wikipédia ↗";
        a.textContent = "Ler na Wikipédia ↗";
        bloco.appendChild(a);
    }

    return bloco;
}


/* ========== Jogador e ranking (salvo no navegador) ========== */

const CHAVE_JOGADORES = "curiosity.jogadores";
const CHAVE_ATUAL = "curiosity.jogadorAtual";

function hojeISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function lerJogadores() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_JOGADORES)) || {};
    } catch {
        return {};
    }
}

function salvarJogadores(jogadores) {
    localStorage.setItem(CHAVE_JOGADORES, JSON.stringify(jogadores));
}

function jogadorAtual() {
    return localStorage.getItem(CHAVE_ATUAL);
}

function entrarComoJogador(nome) {
    nome = nome.trim().slice(0, 20);
    if (!nome) return;

    const jogadores = lerJogadores();
    if (!jogadores[nome]) {
        jogadores[nome] = { respostas: {} };
    }
    salvarJogadores(jogadores);
    localStorage.setItem(CHAVE_ATUAL, nome);
    renderJogador();
}

function sairDoJogador() {
    localStorage.removeItem(CHAVE_ATUAL);
    renderJogador();
}

function registrarResposta(id, escolha, certa, pergunta, correta) {
    const nome = jogadorAtual();
    if (!nome) return;

    const jogadores = lerJogadores();
    jogadores[nome] = jogadores[nome] || { respostas: {} };

    // só a primeira resposta de cada pergunta conta
    if (jogadores[nome].respostas[id]) return;

    jogadores[nome].respostas[id] = { escolha, certa, pergunta, correta };
    salvarJogadores(jogadores);
}

function respostaSalva(id) {
    const nome = jogadorAtual();
    if (!nome) return null;
    return lerJogadores()[nome]?.respostas[id] || null;
}

/* ========== Exportar / importar ========== */

function exportarDados() {
    const nome = jogadorAtual();
    const jogadores = lerJogadores();
    const dados = nome ? { [nome]: jogadores[nome] } : jogadores;

    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `curiosity-lab-${(nome || "todos").replace(/[^\w-]/g, "_")}.json`;
    a.click();

    URL.revokeObjectURL(url);
}

function importarDados(arquivo) {
    const leitor = new FileReader();

    leitor.onload = () => {
        try {
            const recebidos = JSON.parse(leitor.result);
            const jogadores = lerJogadores();
            let novas = 0;
            let repetidas = 0;
            const nomesLidos = [];

            Object.entries(recebidos).forEach(([nome, dados]) => {
                if (["__proto__", "constructor", "prototype"].includes(nome)) return;
                if (!dados || typeof dados.respostas !== "object") return;

                const nomeLimpo = String(nome).slice(0, 20);
                nomesLidos.push(nomeLimpo);
                jogadores[nomeLimpo] = jogadores[nomeLimpo] || { respostas: {} };

                Object.entries(dados.respostas).forEach(([id, r]) => {
                    if (!r || typeof r.certa !== "boolean") return;

                    if (jogadores[nomeLimpo].respostas[id]) {
                        repetidas++;
                        return;
                    }

                    jogadores[nomeLimpo].respostas[id] = {
                        escolha: String(r.escolha ?? ""),
                        certa: r.certa,
                        pergunta: r.pergunta ? String(r.pergunta) : undefined,
                        correta: r.correta ? String(r.correta) : undefined
                    };
                    novas++;
                });
            });

            if (nomesLidos.length === 0) {
                alert("Não encontrei nenhum jogador nesse arquivo.");
                return;
            }

            salvarJogadores(jogadores);

            let msg = `Jogador(es) no arquivo: ${nomesLidos.join(", ")}\n${novas} respostas novas`;
            if (repetidas > 0) msg += `\n${repetidas} você já tinha`;
            if (novas === 0 && repetidas === 0) msg += `\n(o arquivo não tem nenhuma resposta guardada)`;
            alert(msg);

            loadRanking();

        } catch (erro) {
            alert("Esse arquivo não parece ser um backup do Curiosity Lab.");
            console.error(erro);
        }
    };

    leitor.readAsText(arquivo);
}

function criarBotoesDados(recarregar) {
    const area = document.createElement("div");
    area.className = "dados-botoes";

    const exportar = document.createElement("button");
    exportar.className = "link-btn";
    exportar.textContent = "⬇️ Exportar meus dados";
    exportar.addEventListener("click", exportarDados);

    const importar = document.createElement("button");
    importar.className = "link-btn";
    importar.textContent = "⬆️ Importar de um amigo";

    const arquivo = document.createElement("input");
    arquivo.type = "file";
    arquivo.accept = "application/json,.json";
    arquivo.style.display = "none";
    arquivo.addEventListener("change", () => {
        if (arquivo.files[0]) importarDados(arquivo.files[0], recarregar);
    });
    importar.addEventListener("click", () => arquivo.click());

    area.append(exportar, importar, arquivo);
    return area;
}

/* ========== Perfil ========== */

function formatarData(iso) {
    const [a, m, d] = iso.split("-");
    return `${d}/${m}/${a}`;
}

function loadPerfil() {

    const content = document.getElementById("content");
    content.innerHTML = "";

    const titulo = document.createElement("h2");
    titulo.textContent = "👤 Meu perfil";
    content.appendChild(titulo);

    const nome = jogadorAtual();

    if (!nome) {
        const aviso = document.createElement("p");
        aviso.textContent = "Digite seu nome lá em cima para ver seu perfil.";
        content.appendChild(aviso);
        content.appendChild(criarBotoesDados(loadPerfil));
        return;
    }

    const subtitulo = document.createElement("h3");
    subtitulo.textContent = nome;
    content.appendChild(subtitulo);

    content.appendChild(criarBotoesDados(loadPerfil));

    const respostas = Object.entries(lerJogadores()[nome]?.respostas || {});
    const total = respostas.length;
    const acertos = respostas.filter(([, r]) => r.certa).length;
    const erros = total - acertos;
    const pct = total ? Math.round((acertos / total) * 100) : 0;

    const stats = document.createElement("div");
    stats.className = "stats";

    [
        [total, "respondidas"],
        [acertos, "acertos"],
        [erros, "erros"],
        [`${pct}%`, "de acerto"]
    ].forEach(([valor, rotulo]) => {
        const caixa = document.createElement("div");
        caixa.className = "stat";

        const numero = document.createElement("strong");
        numero.textContent = valor;

        const legenda = document.createElement("span");
        legenda.textContent = rotulo;

        caixa.append(numero, legenda);
        stats.appendChild(caixa);
    });

    content.appendChild(stats);

    if (total === 0) {
        const vazio = document.createElement("p");
        vazio.textContent = "Você ainda não respondeu nenhuma pergunta. Vá em \"Avião do dia\" e faça o quiz!";
        content.appendChild(vazio);
        return;
    }

    respostas
        .sort(([a], [b]) => b.localeCompare(a))
        .forEach(([id, r]) => {
            const [data, aviao, n] = id.split("|");

            const bloco = document.createElement("div");
            bloco.className = `resposta ${r.certa ? "certa" : "errada"}`;

            const pergunta = document.createElement("p");
            pergunta.className = "resposta-pergunta";
            pergunta.textContent = r.pergunta || `Pergunta ${Number(n) + 1} (${aviao})`;

            const detalhe = document.createElement("p");
            detalhe.className = "resposta-detalhe";
            detalhe.textContent = `${formatarData(data)} · ${aviao} · você marcou: ${r.escolha} ${r.certa ? "✅" : "❌"}`;

            bloco.append(pergunta, detalhe);

            if (!r.certa && r.correta) {
                const certa = document.createElement("p");
                certa.className = "resposta-detalhe";
                certa.textContent = `Correta: ${r.correta}`;
                bloco.appendChild(certa);
            }

            content.appendChild(bloco);
        });
}

function renderJogador() {
    const area = document.getElementById("jogador");
    area.innerHTML = "";

    const nome = jogadorAtual();

    if (nome) {
        const texto = document.createElement("span");
        texto.textContent = `👤 ${nome} `;

        const trocar = document.createElement("button");
        trocar.className = "link-btn";
        trocar.textContent = "trocar";
        trocar.addEventListener("click", sairDoJogador);

        area.append(texto, trocar);
        return;
    }

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Seu nome ou apelido";
    input.maxLength = 20;

    const entrar = document.createElement("button");
    entrar.className = "link-btn";
    entrar.textContent = "Entrar";

    entrar.addEventListener("click", () => entrarComoJogador(input.value));
    input.addEventListener("keydown", e => {
        if (e.key === "Enter") entrarComoJogador(input.value);
    });

    area.append(input, entrar);
}

function loadRanking() {

    const content = document.getElementById("content");
    content.innerHTML = "";

    const titulo = document.createElement("h2");
    titulo.textContent = "🏆 Ranking";
    content.appendChild(titulo);

    const linhas = Object.entries(lerJogadores())
        .map(([nome, dados]) => {
            const respostas = Object.values(dados.respostas || {});
            return {
                nome,
                acertos: respostas.filter(r => r.certa).length,
                total: respostas.length
            };
        })
        .filter(l => l.total > 0)
        .sort((a, b) =>
            b.acertos - a.acertos ||
            (b.acertos / b.total) - (a.acertos / a.total) ||
            a.nome.localeCompare(b.nome)
        );

    if (linhas.length === 0) {
        const vazio = document.createElement("p");
        vazio.textContent = "Ninguém respondeu ao quiz ainda. Seja o primeiro!";
        content.appendChild(vazio);
        return;
    }

    const tabela = document.createElement("table");
    tabela.className = "ranking";

    const cabecalho = tabela.createTHead().insertRow();
    ["#", "Nome", "Acertos", "Respondidas", "%"].forEach(texto => {
        const th = document.createElement("th");
        th.textContent = texto;
        cabecalho.appendChild(th);
    });

    const corpo = tabela.createTBody();
    const medalhas = ["🥇", "🥈", "🥉"];

    linhas.forEach((l, i) => {
        const tr = corpo.insertRow();
        if (l.nome === jogadorAtual()) tr.className = "eu";

        [
            medalhas[i] || String(i + 1),
            l.nome,
            l.acertos,
            l.total,
            `${Math.round((l.acertos / l.total) * 100)}%`
        ].forEach(valor => {
            tr.insertCell().textContent = valor;
        });
    });

    content.appendChild(tabela);
}

renderJogador();
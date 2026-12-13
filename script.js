
async function loadGame(game) {

     if (game === "aconteceu") {
        return loadAconteceuHoje();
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
            content.appendChild(renderQuiz(plane.perguntas));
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

    function renderQuiz(perguntas) {

        const quiz = document.createElement("div");
        quiz.className = "quiz";

        const titulo = document.createElement("h3");
        titulo.textContent = "🧠 Quiz";
        quiz.appendChild(titulo);

        perguntas.forEach((q, index) => {

            const bloco = document.createElement("div");
            bloco.className = "quiz-pergunta";

            const enunciado = document.createElement("p");
            enunciado.className = "quiz-enunciado";
            enunciado.textContent = `${index + 1}. ${q.pergunta}`;
            bloco.appendChild(enunciado);

            const feedback = document.createElement("p");
            feedback.className = "quiz-feedback";

            const opcoes = shuffle([q.correta, ...q.erradas]);

            opcoes.forEach(texto => {
                const btn = document.createElement("button");
                btn.className = "opcao";
                btn.textContent = texto;

                btn.addEventListener("click", () => {
                    const botoes = bloco.querySelectorAll(".opcao");

                    botoes.forEach(b => {
                        b.disabled = true;
                        if (b.textContent === q.correta) {
                            b.classList.add("correta");
                        }
                    });

                    if (texto === q.correta) {
                        feedback.textContent = "✅ Acertou!";
                    } else {
                        btn.classList.add("errada");
                        feedback.textContent = "❌ Não foi dessa vez.";
                    }
                });

                bloco.appendChild(btn);
            });

            bloco.appendChild(feedback);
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

function falaDeAviacao(evento) {
    const textoEvento = semAcento(evento.text || "");
    const textoPaginas = (evento.pages || [])
        .map(p => semAcento((p.titles?.normalized || "") + " " + (p.extract || "")))
        .join(" ");
    return PALAVRAS_AVIACAO.test(textoEvento + " " + textoPaginas);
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

async function loadGame(game) {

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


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

        const plane = category.avioes[0];

        content.innerHTML = `
            <h2>${plane.nome}</h2>
            <h3>${category.tema}</h3>
            ${plane.curiosidades.map(c => `<p>${c}</p>`).join("")}
        `;
    }
}

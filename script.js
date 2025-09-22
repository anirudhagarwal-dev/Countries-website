fetch("https://api.allorigins.win/raw?url=https://www.apicountries.com/countries")
  .then(res => res.json())
  .then(data => {
    const container = document.getElementById("countries");

    data.forEach(country => {
      const card = document.createElement("div");
      card.className = "country-card";

      card.innerHTML = `
        <img src="${country.flags.png}" alt="${country.name}">
        <h3>${country.name}</h3>
      `;

      container.appendChild(card);
    });
  })
  .catch(err => {
    console.error("Error:", err);
    document.getElementById("countries").innerHTML =
      "<p style='color:red;'>Failed to load countries.</p>";
  });
const fetch = require('node-fetch'); 


module.exports = [{
    command: ['catholic'],
    operate: async ({ m, text, prefix, command, reply }) => {
      const BASE_URL = "https://universalis.com/20250508/jsonpmass.js";  // Example URL for May 8, 2025

      try {
        // Fetch liturgical data from Universalis API
        let response = await fetch(BASE_URL);
        if (!response.ok) {
          throw new Error("Failed to fetch liturgical data.");
        }

        let data = await response.json();

        // Extract date and season information
        const season = data.season || "Ordinary Time";  // Default to Ordinary Time if not provided
        const colour = data.colour || "Green";  // Default to Green if not provided
        const cleanDay = data.day || "Unknown Day";  // Default to Unknown Day if not provided

        // Clean and format readings
        const clean_html = (raw_html) => {
          const soup = new (require('cheerio')).load(raw_html);
          return soup.text().trim();
        }

        // Format the response
        let message = `
📅 Date: ${data.date}
📖 Day: ${cleanDay}
🎨 Colour: ${colour}
⛪ Season: ${season}

📖 First Reading: ${data.Mass_R1.heading} (${data.Mass_R1.source})
${clean_html(data.Mass_R1.text)}

🎵 Psalm: (${data.Mass_Ps.source})
${clean_html(data.Mass_Ps.text)}

📖 Gospel: ${data.Mass_G.heading} (${data.Mass_G.source})
${clean_html(data.Mass_G.text)}
        `;

        // Reply with the formatted message
        reply(message);
      } catch (error) {
        reply(`Error: ${error.message}`);
      }
    }
  }];

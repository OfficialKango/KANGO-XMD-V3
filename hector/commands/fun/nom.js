const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["nom"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "nom" })
}];

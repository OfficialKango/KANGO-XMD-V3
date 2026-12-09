const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["poke"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "poke" })
}];

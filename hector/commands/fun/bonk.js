const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["bonk"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "bonk" })
}];

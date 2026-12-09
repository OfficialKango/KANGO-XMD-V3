const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["yeet"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "yeet" })
}];

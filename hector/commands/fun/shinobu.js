const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["shinobu"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "shinobu" })
}];

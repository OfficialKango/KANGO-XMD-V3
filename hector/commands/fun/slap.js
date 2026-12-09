const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["slap"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "slap" })
}];

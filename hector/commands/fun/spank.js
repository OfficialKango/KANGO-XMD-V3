const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["spank"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "spank" })
}];

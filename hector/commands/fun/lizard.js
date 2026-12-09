const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["lizard"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "lizard" })
}];

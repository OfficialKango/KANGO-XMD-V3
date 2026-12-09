const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["woof"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "woof" })
}];

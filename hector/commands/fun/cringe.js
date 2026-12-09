const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["cringe"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "cringe" })
}];

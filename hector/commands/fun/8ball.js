const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["8ball"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "8ball" })
}];

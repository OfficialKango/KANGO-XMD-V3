const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["wink"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "wink" })
}];

const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["feed"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "feed" })
}];

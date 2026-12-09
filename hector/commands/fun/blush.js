const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["blush"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "blush" })
}];

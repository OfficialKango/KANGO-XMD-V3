const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["avatar"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "avatar" })
}];

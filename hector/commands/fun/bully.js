const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["bully"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "bully" })
}];

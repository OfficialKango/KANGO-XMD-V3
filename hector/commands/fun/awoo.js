const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["awoo"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "awoo" })
}];

const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["handhold"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "handhold" })
}];

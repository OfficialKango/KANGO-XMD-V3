const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["happy"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "happy" })
}];

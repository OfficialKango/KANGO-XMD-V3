const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["wave"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "wave" })
}];

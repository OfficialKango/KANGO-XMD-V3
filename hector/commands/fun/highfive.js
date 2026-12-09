const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["highfive"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "highfive" })
}];

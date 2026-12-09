const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["tickle"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "tickle" })
}];

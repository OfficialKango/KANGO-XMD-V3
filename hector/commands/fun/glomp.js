const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["glomp"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "glomp" })
}];

const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["smug"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "smug" })
}];

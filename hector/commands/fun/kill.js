const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["kill"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "kill" })
}];

const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["smile"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "smile" })
}];

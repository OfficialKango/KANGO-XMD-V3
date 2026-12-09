const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["bite"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "bite" })
}];

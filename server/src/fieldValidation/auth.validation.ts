import * as z from "zod";

const UserVal = z.object({
  userName: z.string(),
  email: z.email(),
  password: z.string().min(6).max(120),
});

type user = z.infer<typeof UserVal>;

const validateUserInput = (inputVal: user) => {
  const validateResult = UserVal.safeParse(inputVal);

  if (!validateResult?.success) {
    // Access granular validation issues safely
    throw Error(validateResult.error.message);
    //   console.log(validateResult.error.message);
  } else {
    // Access the safely typed data payload
    //   console.log(validateResult.data);
    return true;
  }
};

export {validateUserInput}

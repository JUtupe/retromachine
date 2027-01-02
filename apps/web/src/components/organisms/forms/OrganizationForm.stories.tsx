import type { Meta, StoryObj } from "@storybook/react-vite";
import { AxiosError, AxiosHeaders } from "axios";
import { fn } from "storybook/test";
import { OrganizationForm } from "./OrganizationForm";

const meta = {
  title: "organisms/OrganizationForm",
  component: OrganizationForm,
  args: {
    submitLabel: "Zapisz",
    onSubmit: async () => {},
    onError: fn(),
  },
} satisfies Meta<typeof OrganizationForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = {};

export const Edit: Story = {
  args: {
    organization: {
      id: "organization",
      name: "Nordwind",
      slug: "nordwind",
      logo_id: null,
    },
  },
};

/** Save the form to see the error. */
export const TakenAddress: Story = {
  args: {
    ...Edit.args,
    onSubmit: async () => {
      const config = { headers: new AxiosHeaders() };
      throw new AxiosError("Conflict", undefined, config, undefined, {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config,
        data: { statusCode: 409, error: "slug_taken" },
      });
    },
  },
};

import type { ReactNode } from 'react';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import AssignmentReturnOutlinedIcon from '@mui/icons-material/AssignmentReturnOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';

/** Maps backend notification types to a representative icon. */
export const NOTIFICATION_ICONS: Record<string, ReactNode> = {
  ORDER_PLACED: <CheckCircleOutlineIcon fontSize="small" />,
  ORDER_CONFIRMED: <CheckCircleOutlineIcon fontSize="small" />,
  ORDER_SHIPPED: <LocalShippingOutlinedIcon fontSize="small" />,
  ORDER_OUT_FOR_DELIVERY: <LocalShippingOutlinedIcon fontSize="small" />,
  ORDER_DELIVERED: <CheckCircleOutlineIcon fontSize="small" />,
  ORDER_CANCELLED: <NotificationsNoneOutlinedIcon fontSize="small" />,
  PAYMENT_SUCCESS: <AccountBalanceWalletOutlinedIcon fontSize="small" />,
  PAYMENT_FAILED: <AccountBalanceWalletOutlinedIcon fontSize="small" />,
  PAYMENT_PENDING: <AccountBalanceWalletOutlinedIcon fontSize="small" />,
  RETURN_REQUESTED: <AssignmentReturnOutlinedIcon fontSize="small" />,
  RETURN_APPROVED: <AssignmentReturnOutlinedIcon fontSize="small" />,
  RETURN_REJECTED: <AssignmentReturnOutlinedIcon fontSize="small" />,
  RETURN_RECEIVED: <AssignmentReturnOutlinedIcon fontSize="small" />,
  REFUND_INITIATED: <AccountBalanceWalletOutlinedIcon fontSize="small" />,
  REFUND_COMPLETED: <AccountBalanceWalletOutlinedIcon fontSize="small" />,
  REFUND_FAILED: <AccountBalanceWalletOutlinedIcon fontSize="small" />,
  PROMOTION: <LocalOfferOutlinedIcon fontSize="small" />,
  OFFER: <CampaignOutlinedIcon fontSize="small" />,
  WELCOME: <PersonOutlineIcon fontSize="small" />,
  EMAIL_VERIFIED: <MarkEmailReadOutlinedIcon fontSize="small" />,
  PASSWORD_CHANGED: <SecurityOutlinedIcon fontSize="small" />,
  ACCOUNT: <PersonOutlineIcon fontSize="small" />,
};
